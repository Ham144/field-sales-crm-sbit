import axiosInstance from "@/api/axiosInstance";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { X } from "lucide-react";
import React, { useState } from "react";
import toast, { Toaster } from "react-hot-toast";
import ModalConfirmation from "./ModalConfirmation";
import { useUnfinishedList } from "@/store";

const AgendaDetailModal = ({
  selectedAgenda,
  setSelectedAgenda,
  setShowAgendaDetail,
}) => {
  const [selectedTodo, setSelectedTodo] = useState();
  const { setIsOpen } = useUnfinishedList();

  const queryClient = useQueryClient();
  const { mutateAsync: checklistTodo } = useMutation({
    mutationKey: ["agendas", "todo"],
    mutationFn: async (data) => {
      const res = await axiosInstance.put(`/api/agenda/checklist-todo`, data);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(["todos", "agendas"]);
      queryClient.invalidateQueries(["my-agenda-today"]);

      // Update selectedAgenda state to reflect the change
      setSelectedAgenda((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          todo: prev.todo.map((todo) =>
            todo._id === selectedTodo._id
              ? { ...todo, done: true, doneBy: { username: "You" } }
              : todo
          ),
        };
      });

      setSelectedTodo(null);
      document.getElementById("modal_confirmation").close();
      toast.success("Todo berhasil diselesaikan!");
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message);
      if (err.response.status === 402) {
        toast.error("Coba reload agenda, lihat pojok kanan atas dialog ini");
        setShowAgendaDetail(false);
        setSelectedAgenda(null);
      }
    },
  });

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[10000]">
      <Toaster />
      <div className="bg-white rounded-lg p-6 w-full max-w-2xl max-h-[80vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-4">
          <h3 className="font-bold text-lg">{selectedAgenda.highlight}</h3>
          <button
            onClick={() => {
              setShowAgendaDetail(false);
              setIsOpen(false);
              setSelectedAgenda(null);
            }}
            className="btn btn-sm btn-circle btn-ghost"
          >
            <X size={20} />
          </button>
        </div>

        <div className="space-y-4">
          {/* Tanggal */}
          <div>
            <h4 className="font-semibold text-gray-700 mb-2">Tanggal</h4>
            <p className="text-gray-600">
              {new Date(selectedAgenda.tanggal).toLocaleDateString("id-ID", {
                weekday: "long",
                year: "numeric",
                month: "long",
                day: "numeric",
              })}
            </p>
          </div>
          {/* Produk Tawaran */}
          {selectedAgenda.productTawaran &&
            selectedAgenda.productTawaran.length > 0 && (
              <div>
                <h4 className="font-semibold text-gray-700 mb-2">
                  Produk Tawaran
                </h4>
                <div className="space-y-2">
                  {selectedAgenda.productTawaran.map((product, index) => (
                    <div key={index} className="bg-blue-50 p-3 rounded-lg">
                      <div className="flex justify-between items-start">
                        <div>
                          <p className="font-medium text-blue-800">
                            {product.No}
                          </p>
                          <p className="text-sm text-blue-600">
                            {product.Description}
                          </p>
                          <p className="text-xs text-gray-500">
                            Brand: {product.Brand}
                          </p>
                        </div>
                        <div className="flex flex-col gap-y-2">
                          <span className="bg-blue-200 text-blue-800 px-2 py-1 rounded text-sm font-medium">
                            Target: {product.targetQty}
                          </span>
                          <span className="bg-blue-200 text-blue-800 px-2 py-1 rounded text-sm font-medium">
                            Actual: {product.realQty}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          {/* Produk Wajib */}
          {selectedAgenda.productWajib &&
            selectedAgenda.productWajib.length > 0 && (
              <div>
                <h4 className="font-semibold text-gray-700 mb-2">
                  Produk Wajib
                </h4>
                <div className="space-y-2">
                  {selectedAgenda.productWajib.map((product, index) => (
                    <div key={index} className="bg-green-50 p-3 rounded-lg">
                      <div className="flex justify-between items-start">
                        <div>
                          <p className="font-medium text-green-800">
                            {product.No}
                          </p>
                          <p className="text-sm text-green-600">
                            {product.Description}
                          </p>
                          <p className="text-xs text-gray-500">
                            Brand: {product.Brand}
                          </p>
                        </div>
                        <div className="flex flex-col gap-y-2">
                          <span className="bg-green-200 text-green-800 px-2 py-1 rounded text-sm font-medium">
                            Target: {product.targetQty}
                          </span>
                          <span className="bg-green-200 text-green-800 px-2 py-1 rounded text-sm font-medium">
                            Actual: {product.realQty}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          {/* Todo */}
          {selectedAgenda.todo && selectedAgenda.todo.length > 0 && (
            <div>
              <h4 className="font-semibold text-gray-700 mb-2">Todo</h4>
              <div className="space-y-2">
                {selectedAgenda.todo.map((todo, index) => (
                  <div
                    onClick={() => {
                      setSelectedTodo(todo);
                      document.getElementById("modal_confirmation").show();
                    }}
                    key={index}
                    className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 cursor-pointer"
                  >
                    <div
                      className={`w-4 h-4 rounded border-2 ${
                        todo.done
                          ? "bg-green-500 border-green-500"
                          : "border-gray-300"
                      }`}
                    >
                      {todo.done && (
                        <div className="w-full h-full flex items-center justify-center text-white text-xs">
                          ✓
                        </div>
                      )}
                    </div>
                    <span
                      className={`flex-1 ${
                        todo.done
                          ? "line-through text-gray-500"
                          : "text-gray-700"
                      }`}
                    >
                      {todo.task}
                    </span>
                    {todo.doneBy?.username && (
                      <span className="text-xs text-gray-500 badge">
                        By: {todo.doneBy?.username}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
          {/* Note */}
          {selectedAgenda.note && (
            <div>
              <h4 className="font-semibold text-gray-700 mb-2">Catatan</h4>
              <div className="bg-yellow-50 p-3 rounded-lg">
                <p className="text-gray-700">{selectedAgenda.note}</p>
              </div>
            </div>
          )}
          {selectedAgenda.attachments && (
            <div>
              <h2>Attachment</h2>
              <button
                onClick={() => toast("Not implemented yet")}
                className="btn shadow-md"
              >
                Lihat Attachments
              </button>
            </div>
          )}
          {/* Actions */}
          <div className="flex justify-end gap-2 pt-4 border-t">
            <button
              onClick={() => {
                setShowAgendaDetail(false);
                setIsOpen(false);
                setSelectedAgenda(null);
              }}
              className="btn btn-ghost"
            >
              Tutup
            </button>
          </div>
        </div>
      </div>
      <ModalConfirmation
        message={selectedTodo?.task}
        onCancel={() => {
          setSelectedTodo(null);
          document.getElementById("modal_confirmation").close();
        }}
        onConfirm={() =>
          checklistTodo({
            agendaId: selectedAgenda._id,
            todoId: selectedTodo._id,
          })
        }
        title={"Konfirmasi telah menyelesaikan"}
      />
    </div>
  );
};

export default AgendaDetailModal;
